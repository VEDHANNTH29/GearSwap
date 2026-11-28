package com.gearswap.service;

import com.gearswap.dto.report.CreateReportRequest;
import com.gearswap.dto.report.ReportResponse;
import com.gearswap.exception.BadRequestException;
import com.gearswap.exception.ConflictException;
import com.gearswap.exception.ForbiddenException;
import com.gearswap.exception.ResourceNotFoundException;
import com.gearswap.model.Request;
import com.gearswap.model.TrustReport;
import com.gearswap.model.User;
import com.gearswap.repository.RequestRepository;
import com.gearswap.repository.TrustReportRepository;
import com.gearswap.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

@Service
@RequiredArgsConstructor
public class ReportService {

    private static final Set<String> ALLOWED_REASONS = Set.of(
        "Invalid WhatsApp number",
        "No-show at meetup",
        "Item not returned"
    );
    private static final Set<String> REPORTABLE_STATUSES = Set.of("Approved", "Returned");
    private static final int MAX_DETAILS_LENGTH = 300;

    private final TrustReportRepository trustReportRepository;
    private final RequestRepository requestRepository;
    private final UserRepository userRepository;

    @Transactional
    public ReportResponse createReport(CreateReportRequest req, Long reporterId) {
        if (req == null || req.getRequestId() == null || req.getTargetUserId() == null) {
            throw new BadRequestException("Valid requestId and targetUserId are required.");
        }

        String trimmedReason = req.getReason() != null ? req.getReason().trim() : "";
        if (!ALLOWED_REASONS.contains(trimmedReason)) {
            throw new BadRequestException(
                "Reason must be one of: Invalid WhatsApp number, No-show at meetup, Item not returned."
            );
        }

        if (reporterId.equals(req.getTargetUserId())) {
            throw new BadRequestException("You cannot report yourself.");
        }

        String trimmedDetails = null;
        if (req.getDetails() != null && !req.getDetails().trim().isEmpty()) {
            trimmedDetails = req.getDetails().trim();
            if (trimmedDetails.length() > MAX_DETAILS_LENGTH) {
                throw new BadRequestException("Report details must not exceed 300 characters.");
            }
        }

        Request exchangeRequest = requestRepository.findByIdWithAssociations(req.getRequestId())
            .orElseThrow(() -> new ResourceNotFoundException("Exchange request not found."));

        Long requesterId = exchangeRequest.getRequester().getId();
        Long ownerId = exchangeRequest.getOwner().getId();

        boolean reporterIsParticipant = reporterId.equals(requesterId) || reporterId.equals(ownerId);
        if (!reporterIsParticipant) {
            throw new ForbiddenException("Forbidden: You are not a participant in this exchange request.");
        }

        Long expectedCounterpartyId = reporterId.equals(ownerId) ? requesterId : ownerId;
        if (!expectedCounterpartyId.equals(req.getTargetUserId())) {
            throw new BadRequestException("Target user does not match the counterparty for this request.");
        }

        if (!REPORTABLE_STATUSES.contains(exchangeRequest.getStatus())) {
            throw new BadRequestException("Reports can only be submitted for Approved or Returned requests.");
        }

        User targetUser = userRepository.findById(req.getTargetUserId())
            .orElseThrow(() -> new ResourceNotFoundException("Target user not found."));

        if (trustReportRepository.existsByReporterIdAndRequestId(reporterId, req.getRequestId())) {
            throw new ConflictException("You have already submitted a report for this exchange.");
        }

        TrustReport report = TrustReport.builder()
            .reporterId(reporterId)
            .targetUserId(targetUser.getId())
            .requestId(exchangeRequest.getId())
            .reason(trimmedReason)
            .details(trimmedDetails)
            .build();

        try {
            trustReportRepository.saveAndFlush(report);
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("You have already submitted a report for this exchange.");
        }

        userRepository.incrementReportCountAndFlag(targetUser.getId());
        User updatedTarget = userRepository.findById(targetUser.getId()).orElse(targetUser);

        int count = updatedTarget.getReportCount() != null ? updatedTarget.getReportCount() : 0;
        boolean flagged = Boolean.TRUE.equals(updatedTarget.getIsFlagged());

        return ReportResponse.builder()
            .success(true)
            .message("Report submitted. Thank you for helping keep GearSwap trustworthy.")
            .reportCount(count)
            .isFlagged(flagged)
            .build();
    }
}
