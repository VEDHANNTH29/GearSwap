package com.gearswap.service;

import com.gearswap.dto.item.*;
import com.gearswap.exception.BadRequestException;
import com.gearswap.exception.ForbiddenException;
import com.gearswap.exception.ResourceNotFoundException;
import com.gearswap.exception.UnauthorizedException;
import com.gearswap.mapper.ItemMapper;
import com.gearswap.model.Item;
import com.gearswap.model.User;
import com.gearswap.repository.ItemRepository;
import com.gearswap.repository.RequestRepository;
import com.gearswap.repository.UserRepository;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class ItemService {

    private static final Set<String> ALLOWED_CATEGORIES = Set.of("Lab Gear", "Book", "Calculator", "Other");
    private static final Set<String> ALLOWED_LISTING_TYPES = Set.of("Borrow", "Rent", "Sell");
    private static final Set<String> ALLOWED_DEPARTMENTS = Set.of("IT", "CSE", "ECE", "EEE", "Mech", "Civil");
    private static final Pattern SEMESTER_PATTERN = Pattern.compile("^(?:Sem(?:ester)?\\s*)?([1-8])$", Pattern.CASE_INSENSITIVE);

    private static final Map<String, String> CATEGORY_ALIASES = Map.ofEntries(
        Map.entry("book", "Book"),
        Map.entry("books", "Book"),
        Map.entry("books & study materials", "Book"),
        Map.entry("calculator", "Calculator"),
        Map.entry("calculators", "Calculator"),
        Map.entry("scientific calculators", "Calculator"),
        Map.entry("lab gear", "Lab Gear"),
        Map.entry("lab equipment", "Lab Gear"),
        Map.entry("other", "Other"),
        Map.entry("engineering instruments", "Other"),
        Map.entry("stationery & other essentials", "Other")
    );

    private static final Map<String, String> DEPARTMENT_ALIASES = Map.ofEntries(
        Map.entry("it", "IT"),
        Map.entry("information technology", "IT"),
        Map.entry("information technology (it)", "IT"),
        Map.entry("cse", "CSE"),
        Map.entry("computer science", "CSE"),
        Map.entry("computer science (cse)", "CSE"),
        Map.entry("ece", "ECE"),
        Map.entry("electronics", "ECE"),
        Map.entry("electronics (ece)", "ECE"),
        Map.entry("eee", "EEE"),
        Map.entry("electrical", "EEE"),
        Map.entry("electrical (eee)", "EEE"),
        Map.entry("mech", "Mech"),
        Map.entry("mechanical", "Mech"),
        Map.entry("mechanical (mech)", "Mech"),
        Map.entry("civil", "Civil"),
        Map.entry("civil engineering", "Civil")
    );

    private static final Map<String, String> LISTING_TYPE_ALIASES = Map.of(
        "borrow", "Borrow",
        "rent", "Rent",
        "sell", "Sell"
    );

    private static final int MAX_TITLE_LENGTH = 120;
    private static final int MAX_DESCRIPTION_LENGTH = 1000;
    private static final int MAX_IMAGE_URL_LENGTH = 2000;
    private static final int MAX_SEARCH_LENGTH = 100;
    private static final double MAX_PRICE = 1_000_000.0;
    private static final int DEFAULT_LIMIT = 20;
    private static final int MAX_LIMIT = 20;

    private final ItemRepository itemRepository;
    private final UserRepository userRepository;
    private final RequestRepository requestRepository;
    private final ItemMapper itemMapper;

    @Transactional
    public ItemResponse createItem(CreateItemRequest req, Long ownerId) {
        if (ownerId == null) {
            throw new UnauthorizedException("Unauthorized: Please sign in to post items.");
        }
        if (req == null || req.getTitle() == null || req.getTitle().trim().isEmpty()) {
            throw new BadRequestException("Item title is required and must be a non-empty string.");
        }

        String trimmedTitle = req.getTitle().trim();
        if (trimmedTitle.length() > MAX_TITLE_LENGTH) {
            throw new BadRequestException("Item title must not exceed " + MAX_TITLE_LENGTH + " characters.");
        }

        if (req.getDescription() == null || req.getDescription().trim().isEmpty()) {
            throw new BadRequestException("Item description is required and must be a non-empty string.");
        }

        String trimmedDescription = req.getDescription().trim();
        if (trimmedDescription.length() > MAX_DESCRIPTION_LENGTH) {
            throw new BadRequestException("Item description must not exceed " + MAX_DESCRIPTION_LENGTH + " characters.");
        }

        String normalizedCategory = normalizeCategory(req.getCategory());
        String normalizedListingType = normalizeListingType(req.getListingType());
        String normalizedDepartment = normalizeDepartment(req.getDepartment());
        Integer semesterInt = parseSemester(req.getSemester());

        String validatedImageUrl = "";
        if (req.getImageUrl() != null && !req.getImageUrl().trim().isEmpty()) {
            String trimmedUrl = req.getImageUrl().trim();
            if (trimmedUrl.length() > MAX_IMAGE_URL_LENGTH || !isValidHttpUrl(trimmedUrl)) {
                throw new BadRequestException("Image URL must be a valid http or https URL (max " + MAX_IMAGE_URL_LENGTH + " characters).");
            }
            validatedImageUrl = trimmedUrl;
        }

        double finalPrice = 0.0;
        if (!"Borrow".equals(normalizedListingType)) {
            finalPrice = parseAndValidatePrice(req.getPrice(), normalizedListingType);
        }

        User owner = userRepository.findById(ownerId)
            .orElseThrow(() -> new UnauthorizedException("Authenticated user not found. Please sign in again."));

        if (!com.gearswap.mapper.UserMapper.isProfileComplete(owner)) {
            throw new BadRequestException("Please complete your student profile (department and WhatsApp number) before posting items.");
        }

        Item item = Item.builder()
            .title(trimmedTitle)
            .description(trimmedDescription)
            .category(normalizedCategory)
            .listingType(normalizedListingType)
            .price(finalPrice)
            .department(normalizedDepartment)
            .semester(semesterInt)
            .imageUrl(validatedImageUrl)
            .status("Available")
            .isUrgent(Boolean.TRUE.equals(req.getIsUrgent()))
            .owner(owner)
            .build();

        Item saved = itemRepository.save(item);

        return ItemResponse.builder()
            .success(true)
            .message("Item listed successfully.")
            .item(itemMapper.toDto(saved))
            .build();
    }

    @Transactional(readOnly = true)
    public ItemListResponse getMarketplaceItems(
        String category,
        String listingType,
        String department,
        String semester,
        String search,
        Boolean urgentOnly,
        String pageParam,
        String limitParam
    ) {
        String normalizedCategory = (category != null && !category.trim().isEmpty())
            ? normalizeCategory(category, "Invalid category filter. Allowed values: Lab Gear, Book, Calculator, Other.")
            : null;
        String normalizedListingType = (listingType != null && !listingType.trim().isEmpty())
            ? normalizeListingType(listingType, "Invalid listingType filter. Allowed values: Borrow, Rent, Sell.")
            : null;
        String normalizedDepartment = (department != null && !department.trim().isEmpty())
            ? normalizeDepartment(department, "Invalid department filter. Allowed values: IT, CSE, ECE, EEE, Mech, Civil.")
            : null;

        Integer semesterInt = null;
        if (semester != null && !semester.trim().isEmpty()) {
            semesterInt = parseSemester(semester);
        }

        String trimmedSearch = null;
        if (search != null && !search.isEmpty()) {
            trimmedSearch = search.trim();
            if (trimmedSearch.length() > MAX_SEARCH_LENGTH) {
                throw new BadRequestException("Search query must not exceed " + MAX_SEARCH_LENGTH + " characters.");
            }
        }

        int currentPage = parsePositiveInt(pageParam, 1, "Page query parameter must be a positive integer.");
        int requestedLimit = parsePositiveInt(limitParam, DEFAULT_LIMIT, "Limit query parameter must be a positive integer.");
        int effectiveLimit = Math.min(requestedLimit, MAX_LIMIT);

        final Integer finalSemester = semesterInt;
        final String finalSearch = trimmedSearch;

        Specification<Item> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("status"), "Available"));

            if (normalizedCategory != null) {
                predicates.add(cb.equal(root.get("category"), normalizedCategory));
            }
            if (normalizedListingType != null) {
                predicates.add(cb.equal(root.get("listingType"), normalizedListingType));
            }
            if (normalizedDepartment != null) {
                predicates.add(cb.equal(root.get("department"), normalizedDepartment));
            }
            if (finalSemester != null) {
                predicates.add(cb.equal(root.get("semester"), finalSemester));
            }
            if (Boolean.TRUE.equals(urgentOnly)) {
                predicates.add(cb.isTrue(root.get("isUrgent")));
            }
            if (finalSearch != null && !finalSearch.isEmpty()) {
                String escaped = escapeLike(finalSearch.toLowerCase());
                String pattern = "%" + escaped + "%";
                predicates.add(
                    cb.or(
                        cb.like(cb.lower(root.get("title")), pattern, '\\'),
                        cb.like(cb.lower(root.get("description")), pattern, '\\')
                    )
                );
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        PageRequest pageable = PageRequest.of(
            currentPage - 1,
            effectiveLimit,
            Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"))
        );

        Page<Item> pageResult = itemRepository.findAll(spec, pageable);
        List<ItemDto> dtos = pageResult.getContent().stream().map(itemMapper::toDto).toList();

        return ItemListResponse.builder()
            .success(true)
            .items(dtos)
            .pagination(
                PaginationDto.builder()
                    .currentPage(currentPage)
                    .totalPages(pageResult.getTotalPages())
                    .totalItems(pageResult.getTotalElements())
                    .limit(effectiveLimit)
                    .build()
            )
            .build();
    }

    @Transactional(readOnly = true)
    public MyItemsResponse getMyItems(Long ownerId) {
        List<ItemDto> dtos = itemRepository.findByOwnerIdOrderByCreatedAtDesc(ownerId)
            .stream()
            .map(itemMapper::toDto)
            .toList();

        return MyItemsResponse.builder()
            .success(true)
            .items(dtos)
            .build();
    }

    @Transactional
    public void deleteItem(Long itemId, Long userId) {
        Item item = itemRepository.findByIdWithOwner(itemId)
            .orElseThrow(() -> new ResourceNotFoundException("Item not found."));

        if (!item.getOwner().getId().equals(userId)) {
            throw new ForbiddenException("Forbidden: You are not authorized to delete this listing.");
        }

        requestRepository.deleteByItemId(itemId);
        itemRepository.delete(item);
    }

    private String normalizeCategory(String rawCategory) {
        return normalizeCategory(rawCategory, "Category must be one of: Lab Gear, Book, Calculator, Other.");
    }

    private String normalizeCategory(String rawCategory, String errorMessage) {
        if (rawCategory == null || rawCategory.trim().isEmpty()) {
            throw new BadRequestException(errorMessage);
        }
        String trimmed = rawCategory.trim();
        if (ALLOWED_CATEGORIES.contains(trimmed)) {
            return trimmed;
        }
        String mapped = CATEGORY_ALIASES.get(trimmed.toLowerCase(Locale.ROOT));
        if (mapped == null) {
            throw new BadRequestException(errorMessage);
        }
        return mapped;
    }

    private String normalizeListingType(String rawListingType) {
        return normalizeListingType(rawListingType, "Listing type must be one of: Borrow, Rent, Sell.");
    }

    private String normalizeListingType(String rawListingType, String errorMessage) {
        if (rawListingType == null || rawListingType.trim().isEmpty()) {
            throw new BadRequestException(errorMessage);
        }
        String trimmed = rawListingType.trim();
        if (ALLOWED_LISTING_TYPES.contains(trimmed)) {
            return trimmed;
        }
        String mapped = LISTING_TYPE_ALIASES.get(trimmed.toLowerCase(Locale.ROOT));
        if (mapped == null) {
            throw new BadRequestException(errorMessage);
        }
        return mapped;
    }

    private String normalizeDepartment(String rawDepartment) {
        return normalizeDepartment(rawDepartment, "Department must be one of: IT, CSE, ECE, EEE, Mech, Civil.");
    }

    private String normalizeDepartment(String rawDepartment, String errorMessage) {
        if (rawDepartment == null || rawDepartment.trim().isEmpty()) {
            throw new BadRequestException(errorMessage);
        }
        String trimmed = rawDepartment.trim();
        if (ALLOWED_DEPARTMENTS.contains(trimmed)) {
            return trimmed;
        }
        String mapped = DEPARTMENT_ALIASES.get(trimmed.toLowerCase(Locale.ROOT));
        if (mapped == null) {
            throw new BadRequestException(errorMessage);
        }
        return mapped;
    }

    private Integer parseSemester(Object rawSemester) {
        if (rawSemester == null) {
            throw new BadRequestException("Semester must be one of: Sem 1 to Sem 8.");
        }
        if (rawSemester instanceof Number num) {
            int val = num.intValue();
            if (val >= 1 && val <= 8 && num.doubleValue() == val) {
                return val;
            }
            throw new BadRequestException("Semester must be one of: Sem 1 to Sem 8.");
        }
        if (rawSemester instanceof String str) {
            Matcher matcher = SEMESTER_PATTERN.matcher(str.trim());
            if (matcher.matches()) {
                return Integer.parseInt(matcher.group(1));
            }
        }
        throw new BadRequestException("Semester must be one of: Sem 1 to Sem 8.");
    }

    private double parseAndValidatePrice(Object rawPrice, String listingType) {
        double val;
        if (rawPrice instanceof Number num) {
            val = num.doubleValue();
        } else if (rawPrice instanceof String str && !str.trim().isEmpty()) {
            try {
                val = Double.parseDouble(str.trim());
            } catch (NumberFormatException ex) {
                throw new BadRequestException(
                    "Price for " + listingType + " listings must be a valid non-negative number up to 1000000."
                );
            }
        } else {
            throw new BadRequestException(
                "Price for " + listingType + " listings must be a valid non-negative number up to 1000000."
            );
        }
        if (!Double.isFinite(val) || val < 0 || val > MAX_PRICE) {
            throw new BadRequestException(
                "Price for " + listingType + " listings must be a valid non-negative number up to 1000000."
            );
        }
        return val;
    }

    private boolean isValidHttpUrl(String value) {
        try {
            URI uri = URI.create(value);
            String scheme = uri.getScheme();
            return ("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme))
                && uri.getHost() != null;
        } catch (Exception ex) {
            return false;
        }
    }

    private int parsePositiveInt(String rawValue, int defaultValue, String errorMessage) {
        if (rawValue == null || rawValue.isEmpty()) {
            return defaultValue;
        }
        if (!rawValue.matches("^\\d+$")) {
            throw new BadRequestException(errorMessage);
        }
        try {
            int parsed = Integer.parseInt(rawValue);
            if (parsed < 1) {
                throw new BadRequestException(errorMessage);
            }
            return parsed;
        } catch (NumberFormatException ex) {
            throw new BadRequestException(errorMessage);
        }
    }

    private String escapeLike(String input) {
        return input
            .replace("\\", "\\\\")
            .replace("%", "\\%")
            .replace("_", "\\_");
    }
}
