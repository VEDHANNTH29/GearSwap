package com.gearswap.service;

import com.gearswap.dto.auth.*;
import com.gearswap.exception.*;
import com.gearswap.mapper.UserMapper;
import com.gearswap.model.User;
import com.gearswap.repository.UserRepository;
import com.gearswap.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final Set<String> ALLOWED_DEPARTMENTS = Set.of("IT", "CSE", "ECE", "EEE", "Mech", "Civil");
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Pattern INDIAN_MOBILE_PATTERN = Pattern.compile("^[6-9]\\d{9}$");
    private static final Pattern OTP_PATTERN = Pattern.compile("^\\d{6}$");
    private static final Set<String> DUMMY_MOBILE_NUMBERS = Set.of(
        "9876543210",
        "6789012345",
        "7890123456",
        "8901234567"
    );
    private static final int OTP_EXPIRY_MINUTES = 10;
    private static final int MAX_OTP_ATTEMPTS = 5;

    private final SecureRandom secureRandom = new SecureRandom();

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final UserMapper userMapper;
    private final OtpEmailService otpEmailService;
    private final GoogleTokenVerifierService googleTokenVerifierService;

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        if (req == null
            || isBlank(req.getName())
            || isBlank(req.getEmail())
            || req.getPassword() == null || req.getPassword().isEmpty()
            || isBlank(req.getDepartment())
            || isBlank(req.getWhatsappNumber())) {
            throw new BadRequestException("All fields (name, email, password, department, whatsappNumber) are required.");
        }

        String trimmedName = req.getName().trim();
        String normalizedEmail = req.getEmail().trim().toLowerCase();
        String trimmedDepartment = req.getDepartment().trim();

        if (!EMAIL_PATTERN.matcher(normalizedEmail).matches()) {
            throw new BadRequestException("Please provide a valid email address.");
        }

        if (req.getPassword().length() < 8) {
            throw new BadRequestException("Password must be at least 8 characters long.");
        }

        if (!ALLOWED_DEPARTMENTS.contains(trimmedDepartment)) {
            throw new BadRequestException("Department must be one of: IT, CSE, ECE, EEE, Mech, Civil.");
        }

        String validatedWhatsapp = normalizeAndValidateIndianWhatsapp(req.getWhatsappNumber());

        String rawOtp = generateSixDigitOtp();
        String hashedOtp = passwordEncoder.encode(rawOtp);
        LocalDateTime otpExpiry = LocalDateTime.now().plusMinutes(OTP_EXPIRY_MINUTES);

        Optional<User> existingOpt = userRepository.findByEmail(normalizedEmail);
        User user;

        if (existingOpt.isPresent()) {
            User existing = existingOpt.get();
            if (existing.isEmailVerified()) {
                throw new ConflictException("An account with this email is already registered.");
            }
            existing.setName(trimmedName);
            existing.setPassword(passwordEncoder.encode(req.getPassword()));
            existing.setDepartment(trimmedDepartment);
            existing.setWhatsappNumber(validatedWhatsapp);
            existing.setCollegeVerified(User.isCollegeDomain(normalizedEmail));
            existing.setAuthProvider("LOCAL");
            existing.setOtpCode(hashedOtp);
            existing.setOtpExpiry(otpExpiry);
            existing.setOtpAttempts(0);
            user = existing;
        } else {
            user = User.builder()
                .name(trimmedName)
                .email(normalizedEmail)
                .password(passwordEncoder.encode(req.getPassword()))
                .department(trimmedDepartment)
                .whatsappNumber(validatedWhatsapp)
                .isEmailVerified(false)
                .isCollegeVerified(User.isCollegeDomain(normalizedEmail))
                .otpCode(hashedOtp)
                .otpExpiry(otpExpiry)
                .otpAttempts(0)
                .authProvider("LOCAL")
                .build();
        }

        User saved = userRepository.save(user);
        otpEmailService.sendOtpEmail(saved.getEmail(), rawOtp);

        return AuthResponse.builder()
            .message("Verification OTP sent to your email. Please enter the 6-digit code.")
            .requiresOtp(true)
            .email(saved.getEmail())
            .build();
    }

    @Transactional(noRollbackFor = BadRequestException.class)
    public AuthResponse verifyOtp(VerifyOtpRequest req) {
        if (req == null || isBlank(req.getEmail()) || isBlank(req.getOtp())) {
            throw new BadRequestException("Email and 6-digit OTP code are required.");
        }

        String normalizedEmail = req.getEmail().trim().toLowerCase();
        String trimmedOtp = req.getOtp().trim();

        if (!OTP_PATTERN.matcher(trimmedOtp).matches()) {
            throw new BadRequestException("Please enter a valid 6-digit OTP code.");
        }

        User user = userRepository.findByEmail(normalizedEmail)
            .orElseThrow(() -> new BadRequestException("Invalid email or verification code."));

        if (user.isEmailVerified()) {
            String token = jwtUtil.generateToken(user.getId());
            return AuthResponse.builder()
                .message("Email is already verified.")
                .token(token)
                .user(userMapper.toDto(user))
                .profileComplete(UserMapper.isProfileComplete(user))
                .build();
        }

        if (user.getOtpCode() == null || user.getOtpExpiry() == null) {
            throw new BadRequestException("No active verification code found. Please request a new OTP.");
        }

        if (user.getOtpExpiry().isBefore(LocalDateTime.now())) {
            user.setOtpCode(null);
            user.setOtpExpiry(null);
            user.setOtpAttempts(0);
            userRepository.save(user);
            throw new BadRequestException("OTP code has expired. Please request a new code.");
        }

        int currentAttempts = user.getOtpAttempts() != null ? user.getOtpAttempts() : 0;
        if (currentAttempts >= MAX_OTP_ATTEMPTS) {
            user.setOtpCode(null);
            user.setOtpExpiry(null);
            user.setOtpAttempts(0);
            userRepository.save(user);
            throw new BadRequestException("Too many failed OTP attempts. Please request a new OTP.");
        }

        if (!passwordEncoder.matches(trimmedOtp, user.getOtpCode())) {
            int nextAttempts = currentAttempts + 1;
            if (nextAttempts >= MAX_OTP_ATTEMPTS) {
                user.setOtpCode(null);
                user.setOtpExpiry(null);
                user.setOtpAttempts(0);
                userRepository.save(user);
                throw new BadRequestException("Too many failed OTP attempts. Please request a new OTP.");
            }
            user.setOtpAttempts(nextAttempts);
            userRepository.save(user);
            throw new BadRequestException("Invalid 6-digit OTP code.");
        }

        user.setEmailVerified(true);
        user.setOtpCode(null);
        user.setOtpExpiry(null);
        user.setOtpAttempts(0);
        User saved = userRepository.save(user);

        String token = jwtUtil.generateToken(saved.getId());

        return AuthResponse.builder()
            .message("Email verified successfully.")
            .token(token)
            .user(userMapper.toDto(saved))
            .profileComplete(UserMapper.isProfileComplete(saved))
            .build();
    }

    @Transactional
    public AuthResponse resendOtp(ResendOtpRequest req) {
        if (req == null || isBlank(req.getEmail())) {
            throw new BadRequestException("Email address is required.");
        }

        String normalizedEmail = req.getEmail().trim().toLowerCase();
        User user = userRepository.findByEmail(normalizedEmail)
            .orElseThrow(() -> new ResourceNotFoundException("No account found with this email address."));

        if (user.isEmailVerified()) {
            throw new BadRequestException("This email is already verified. Please sign in.");
        }

        String freshOtp = generateSixDigitOtp();
        user.setOtpCode(passwordEncoder.encode(freshOtp));
        user.setOtpExpiry(LocalDateTime.now().plusMinutes(OTP_EXPIRY_MINUTES));
        user.setOtpAttempts(0);
        userRepository.save(user);

        otpEmailService.sendOtpEmail(user.getEmail(), freshOtp);

        return AuthResponse.builder()
            .message("A new 6-digit verification OTP has been sent to your email.")
            .requiresOtp(true)
            .email(user.getEmail())
            .build();
    }

    @Transactional
    public AuthResponse login(LoginRequest req) {
        if (req == null || isBlank(req.getEmail()) || req.getPassword() == null || req.getPassword().isEmpty()) {
            throw new BadRequestException("Email and password are required.");
        }

        String normalizedEmail = req.getEmail().trim().toLowerCase();
        User user = userRepository.findByEmail(normalizedEmail)
            .orElseThrow(() -> new UnauthorizedException("Invalid email or password."));

        if ("GOOGLE".equals(user.getAuthProvider()) && (user.getPassword() == null || user.getPassword().isEmpty())) {
            throw new UnauthorizedException("This account uses Google Sign-In. Please click 'Continue with Google'.");
        }

        if (user.getPassword() == null || !passwordEncoder.matches(req.getPassword(), user.getPassword())) {
            throw new UnauthorizedException("Invalid email or password.");
        }

        // Migrated legacy users created before OTP rollout have no otpCode/otpExpiry; avoid locking them out.
        boolean isLegacyMigratedUser = !user.isEmailVerified()
            && user.getOtpCode() == null
            && user.getOtpExpiry() == null;

        if (!user.isEmailVerified() && !isLegacyMigratedUser) {
            throw new OtpRequiredException(
                "Please verify your email with the 6-digit OTP before signing in.",
                user.getEmail()
            );
        }

        if (isLegacyMigratedUser) {
            user.setEmailVerified(true);
            user = userRepository.save(user);
        }

        String token = jwtUtil.generateToken(user.getId());

        return AuthResponse.builder()
            .message("Login successful.")
            .token(token)
            .user(userMapper.toDto(user))
            .profileComplete(UserMapper.isProfileComplete(user))
            .build();
    }

    public AuthResponse googleLogin(GoogleAuthRequest req) {
        if (req == null || isBlank(req.getCredential())) {
            throw new BadRequestException("Google credential token is required.");
        }

        GoogleTokenVerifierService.GoogleProfile profile = googleTokenVerifierService.verify(req.getCredential());
        String normalizedEmail = profile.email() != null ? profile.email().trim().toLowerCase() : "";

        Optional<User> existingOpt = userRepository.findByEmail(normalizedEmail);
        User user;

        if (existingOpt.isPresent()) {
            user = markGoogleVerifiedAndSaveIfNeeded(existingOpt.get(), normalizedEmail);
        } else {
            User newUser = User.builder()
                .name(profile.name())
                .email(normalizedEmail)
                // Use empty strings instead of null so legacy MySQL NOT NULL columns never throw 409
                .password("")
                .department("")
                .whatsappNumber("")
                .isEmailVerified(true)
                .isCollegeVerified(User.isCollegeDomain(normalizedEmail))
                .authProvider("GOOGLE")
                .build();

            try {
                user = userRepository.save(newUser);
            } catch (DataIntegrityViolationException ex) {
                // Handle concurrent Google Sign-In requests for the same email by logging in the existing row
                user = userRepository.findByEmail(normalizedEmail)
                    .map(found -> markGoogleVerifiedAndSaveIfNeeded(found, normalizedEmail))
                    .orElseThrow(() -> ex);
            }
        }

        String token = jwtUtil.generateToken(user.getId());
        boolean profileComplete = UserMapper.isProfileComplete(user);

        return AuthResponse.builder()
            .message(profileComplete ? "Signed in with Google." : "Signed in with Google. Please complete your student profile.")
            .token(token)
            .user(userMapper.toDto(user))
            .profileComplete(profileComplete)
            .build();
    }

    private User markGoogleVerifiedAndSaveIfNeeded(User user, String normalizedEmail) {
        boolean dirty = false;
        if (!user.isEmailVerified()) {
            user.setEmailVerified(true);
            user.setOtpCode(null);
            user.setOtpExpiry(null);
            user.setOtpAttempts(0);
            dirty = true;
        }
        if (!user.isCollegeVerified() && User.isCollegeDomain(normalizedEmail)) {
            user.setCollegeVerified(true);
            dirty = true;
        }
        return dirty ? userRepository.save(user) : user;
    }

    @Transactional
    public AuthResponse completeProfile(Long userId, CompleteProfileRequest req) {
        if (req == null || isBlank(req.getDepartment()) || isBlank(req.getWhatsappNumber())) {
            throw new BadRequestException("Department and WhatsApp number are required.");
        }

        String trimmedDepartment = req.getDepartment().trim();
        if (!ALLOWED_DEPARTMENTS.contains(trimmedDepartment)) {
            throw new BadRequestException("Department must be one of: IT, CSE, ECE, EEE, Mech, Civil.");
        }

        String validatedWhatsapp = normalizeAndValidateIndianWhatsapp(req.getWhatsappNumber());

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found."));

        user.setDepartment(trimmedDepartment);
        user.setWhatsappNumber(validatedWhatsapp);
        User saved = userRepository.save(user);

        return AuthResponse.builder()
            .message("Student profile completed successfully.")
            .user(userMapper.toDto(saved))
            .profileComplete(true)
            .build();
    }

    @Transactional(readOnly = true)
    public UserMeResponse getMe(Long userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        return new UserMeResponse(userMapper.toDto(user));
    }

    public static String normalizeAndValidateIndianWhatsapp(String rawWhatsapp) {
        if (rawWhatsapp == null || rawWhatsapp.trim().isEmpty()) {
            throw new BadRequestException("Please enter a valid 10-digit Indian WhatsApp number.");
        }

        String cleaned = rawWhatsapp.trim().replaceAll("[\\s\\-().]+", "");
        if (cleaned.startsWith("+")) {
            cleaned = cleaned.substring(1);
        }

        if (cleaned.length() == 12 && cleaned.startsWith("91")) {
            cleaned = cleaned.substring(2);
        } else if (cleaned.length() == 11 && cleaned.startsWith("0")) {
            cleaned = cleaned.substring(1);
        }

        if (!INDIAN_MOBILE_PATTERN.matcher(cleaned).matches()) {
            throw new BadRequestException("Please enter a valid 10-digit Indian WhatsApp number starting with 6, 7, 8, or 9.");
        }

        if (cleaned.chars().distinct().count() == 1 || DUMMY_MOBILE_NUMBERS.contains(cleaned)) {
            throw new BadRequestException("Please enter your real WhatsApp number (dummy or repetitive numbers are not allowed).");
        }

        return cleaned;
    }

    private String generateSixDigitOtp() {
        return String.format("%06d", 100000 + secureRandom.nextInt(900000));
    }

    private boolean isBlank(String val) {
        return val == null || val.trim().isEmpty();
    }
}
