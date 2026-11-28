package com.gearswap.service;

import com.gearswap.dto.request.*;
import com.gearswap.exception.BadRequestException;
import com.gearswap.exception.ConflictException;
import com.gearswap.exception.ForbiddenException;
import com.gearswap.exception.ResourceNotFoundException;
import com.gearswap.mapper.RequestMapper;
import com.gearswap.model.Item;
import com.gearswap.model.Request;
import com.gearswap.model.User;
import com.gearswap.repository.ItemRepository;
import com.gearswap.repository.RequestRepository;
import com.gearswap.repository.TrustReportRepository;
import com.gearswap.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class RequestService {

    private static final int MAX_MESSAGE_LENGTH = 500;
    private static final int MAX_MEETUP_SPOT_LENGTH = 150;
    private static final Set<String> RETURN_ELIGIBLE_TYPES = Set.of("Borrow", "Rent");
    private static final Set<String> VALID_ACTIONS = Set.of("Approved", "Rejected");

    private final RequestRepository requestRepository;
    private final ItemRepository itemRepository;
    private final UserRepository userRepository;
    private final TrustReportRepository trustReportRepository;
    private final RequestMapper requestMapper;

    @Transactional
    public RequestResponse createRequest(CreateExchangeRequest req, Long requesterId) {
        if (req == null) {
            throw new BadRequestException("Valid itemId is required.");
        }

        Long itemId = parseItemId(req.getItemId());

        String trimmedMessage = "";
        if (req.getMessage() != null) {
            trimmedMessage = req.getMessage().trim();
            if (trimmedMessage.length() > MAX_MESSAGE_LENGTH) {
                throw new BadRequestException("Request message must not exceed 500 characters.");
            }
        }

        Item item = itemRepository.findByIdWithOwner(itemId)
            .orElseThrow(() -> new ResourceNotFoundException("Item not found."));

        if (item.getOwner().getId().equals(requesterId)) {
            throw new BadRequestException("You cannot request your own item");
        }

        if (requestRepository.existsByItemIdAndRequesterIdAndStatus(itemId, requesterId, "Pending")) {
            throw new ConflictException("You already have a pending request for this item.");
        }

        LocalDate validatedReturnDate = null;
        if (RETURN_ELIGIBLE_TYPES.contains(item.getListingType())) {
            validatedReturnDate = parseAndValidateReturnDate(req.getReturnDate());
        }

        User requester = userRepository.findById(requesterId)
            .orElseThrow(() -> new ResourceNotFoundException("Requester account not found."));

        if (!com.gearswap.mapper.UserMapper.isProfileComplete(requester)) {
            throw new BadRequestException("Please complete your student profile (department and WhatsApp number) before requesting items.");
        }

        if (!"Available".equals(item.getStatus())) {
            throw new ConflictException("This item is no longer available");
        }

        // Atomic conditional SQL update prevents concurrent double-booking
        int updatedRows = itemRepository.reserveItemAtomically(itemId, requesterId);
        if (updatedRows == 0) {
            throw new ConflictException("This item is no longer available");
        }

        String validatedMeetupSpot = sanitizeMeetupSpot(req.getMeetupSpot());

        Request created = Request.builder()
            .item(item)
            .requester(requester)
            .owner(item.getOwner())
            .message(trimmedMessage)
            .meetupSpot(validatedMeetupSpot)
            .returnDate(validatedReturnDate)
            .status("Pending")
            .build();

        Request saved = requestRepository.save(created);
        // Reflect updated status on item reference in returned DTO
        item.setStatus("Requested");

        return RequestResponse.builder()
            .success(true)
            .message("Your request has been sent successfully.")
            .request(requestMapper.toOutgoingDto(saved))
            .build();
    }

    @Transactional(readOnly = true)
    public RequestListResponse getIncomingRequests(Long ownerId) {
        Set<Long> reportedRequestIds = trustReportRepository.findReportedRequestIdsByReporterId(ownerId);
        List<RequestDto> dtos = requestRepository.findByOwnerIdOrderByCreatedAtDesc(ownerId)
            .stream()
            .map(req -> requestMapper.toIncomingDto(req, reportedRequestIds.contains(req.getId())))
            .toList();

        return RequestListResponse.builder()
            .success(true)
            .requests(dtos)
            .build();
    }

    @Transactional(readOnly = true)
    public RequestListResponse getOutgoingRequests(Long requesterId) {
        Set<Long> reportedRequestIds = trustReportRepository.findReportedRequestIdsByReporterId(requesterId);
        List<RequestDto> dtos = requestRepository.findByRequesterIdOrderByCreatedAtDesc(requesterId)
            .stream()
            .map(req -> requestMapper.toOutgoingDto(req, reportedRequestIds.contains(req.getId())))
            .toList();

        return RequestListResponse.builder()
            .success(true)
            .requests(dtos)
            .build();
    }

    @Transactional
    public RequestResponse respondToRequest(Long requestId, RespondRequest body, Long ownerId) {
        String action = body != null ? body.getAction() : null;
        if (action == null || !VALID_ACTIONS.contains(action)) {
            throw new BadRequestException("Action must be either \"Approved\" or \"Rejected\".");
        }

        Request request = requestRepository.findByIdWithAssociations(requestId)
            .orElseThrow(() -> new ResourceNotFoundException("Request not found."));

        if (!request.getOwner().getId().equals(ownerId)) {
            throw new ForbiddenException("Forbidden: Only the item owner can respond to this request.");
        }

        if (!"Pending".equals(request.getStatus())) {
            throw new BadRequestException("Cannot respond to a request that is already " + request.getStatus() + ".");
        }

        if (body.getMeetupSpot() != null) {
            request.setMeetupSpot(sanitizeMeetupSpot(body.getMeetupSpot()));
        }

        String nextItemStatus = "Approved".equals(action) ? "Handed Over" : "Available";

        request.setStatus(action);
        request.getItem().setStatus(nextItemStatus);

        itemRepository.updateStatusByOwner(request.getItem().getId(), ownerId, nextItemStatus);
        Request saved = requestRepository.save(request);

        String message = "Approved".equals(action)
            ? "Request approved. WhatsApp contact is now available."
            : "Request rejected. The item is available again.";

        return RequestResponse.builder()
            .success(true)
            .message(message)
            .request(requestMapper.toIncomingDto(saved, false))
            .build();
    }

    @Transactional
    public RequestResponse markAsReturned(Long requestId, Long ownerId) {
        Request request = requestRepository.findByIdWithAssociations(requestId)
            .orElseThrow(() -> new ResourceNotFoundException("Request not found."));

        if (!request.getOwner().getId().equals(ownerId)) {
            throw new ForbiddenException("Forbidden: Only the item owner can confirm item return.");
        }

        if (!"Approved".equals(request.getStatus())) {
            throw new BadRequestException("Only approved requests can be marked as returned.");
        }

        Item item = request.getItem();
        if (item == null || !RETURN_ELIGIBLE_TYPES.contains(item.getListingType())) {
            throw new BadRequestException("Only Borrow and Rent items can be marked as returned.");
        }

        request.setStatus("Returned");
        item.setStatus("Available");

        itemRepository.updateStatusByOwner(item.getId(), ownerId, "Available");
        Request saved = requestRepository.save(request);
        boolean reported = trustReportRepository.existsByReporterIdAndRequestId(ownerId, saved.getId());

        return RequestResponse.builder()
            .success(true)
            .message("Return confirmed. The item is back in the marketplace.")
            .request(requestMapper.toIncomingDto(saved, reported))
            .build();
    }

    private String sanitizeMeetupSpot(String rawMeetupSpot) {
        if (rawMeetupSpot == null) {
            return null;
        }
        String trimmed = rawMeetupSpot.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        if (trimmed.length() > MAX_MEETUP_SPOT_LENGTH) {
            throw new BadRequestException("Campus meetup spot must not exceed " + MAX_MEETUP_SPOT_LENGTH + " characters.");
        }
        return trimmed;
    }

    private Long parseItemId(Object rawItemId) {
        if (rawItemId instanceof Number num) {
            long val = num.longValue();
            if (val > 0 && num.doubleValue() == val) {
                return val;
            }
        } else if (rawItemId instanceof String str && str.trim().matches("^\\d+$")) {
            long val = Long.parseLong(str.trim());
            if (val > 0) {
                return val;
            }
        }
        throw new BadRequestException("Valid itemId is required.");
    }

    private LocalDate parseAndValidateReturnDate(String rawReturnDate) {
        if (rawReturnDate == null || rawReturnDate.trim().isEmpty()) {
            throw new BadRequestException("Expected return date is required for Borrow and Rent items.");
        }

        String trimmed = rawReturnDate.trim();
        LocalDate today = LocalDate.now();

        if (trimmed.matches("^\\d{4}-\\d{2}-\\d{2}$")) {
            try {
                LocalDate parsed = LocalDate.parse(trimmed);
                if (parsed.isBefore(today)) {
                    throw new BadRequestException("Return date cannot be in the past.");
                }
                return parsed;
            } catch (DateTimeParseException ex) {
                throw new BadRequestException("Invalid return date provided.");
            }
        }

        try {
            Instant instant = Instant.parse(trimmed);
            if (instant.isBefore(Instant.now().minusSeconds(1))) {
                throw new BadRequestException("Return date cannot be in the past.");
            }
            return instant.atZone(ZoneId.systemDefault()).toLocalDate();
        } catch (DateTimeParseException ex) {
            throw new BadRequestException("Invalid return date format.");
        }
    }
}
