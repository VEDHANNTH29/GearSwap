package com.gearswap.mapper;

import com.gearswap.dto.request.RequestDto;
import com.gearswap.dto.request.RequestItemSummaryDto;
import com.gearswap.dto.request.RequestPersonDto;
import com.gearswap.model.Item;
import com.gearswap.model.Request;
import com.gearswap.model.User;
import org.springframework.stereotype.Component;

@Component
public class RequestMapper {

    public RequestDto toIncomingDto(Request request) {
        return toIncomingDto(request, false);
    }

    public RequestDto toIncomingDto(Request request, boolean reportedByMe) {
        boolean isApproved = "Approved".equals(request.getStatus());
        return map(request, isApproved, false, reportedByMe);
    }

    public RequestDto toOutgoingDto(Request request) {
        return toOutgoingDto(request, false);
    }

    public RequestDto toOutgoingDto(Request request, boolean reportedByMe) {
        boolean isApproved = "Approved".equals(request.getStatus());
        return map(request, false, isApproved, reportedByMe);
    }

    private RequestDto map(
        Request request,
        boolean includeRequesterWhatsapp,
        boolean includeOwnerWhatsapp,
        boolean reportedByMe
    ) {
        Item item = request.getItem();
        RequestItemSummaryDto itemSummary = item == null
            ? null
            : RequestItemSummaryDto.builder()
                .id(item.getId())
                .title(item.getTitle())
                .category(item.getCategory())
                .listingType(item.getListingType())
                .price(item.getPrice())
                .imageUrl(item.getImageUrl() != null ? item.getImageUrl() : "")
                .status(item.getStatus())
                .build();

        return RequestDto.builder()
            .id(request.getId())
            .itemId(itemSummary)
            .requesterId(toPersonDto(request.getRequester(), includeRequesterWhatsapp))
            .ownerId(toPersonDto(request.getOwner(), includeOwnerWhatsapp))
            .message(request.getMessage() != null ? request.getMessage() : "")
            .meetupSpot(request.getMeetupSpot() != null ? request.getMeetupSpot() : "")
            .returnDate(request.getReturnDate())
            .status(request.getStatus())
            .reportedByMe(reportedByMe)
            .createdAt(request.getCreatedAt())
            .build();
    }

    private RequestPersonDto toPersonDto(User person, boolean includeWhatsapp) {
        if (person == null) return null;
        return RequestPersonDto.builder()
            .id(person.getId())
            .name(person.getName())
            .department(person.getDepartment())
            .isCollegeVerified(person.isCollegeVerified())
            .whatsappNumber(includeWhatsapp ? person.getWhatsappNumber() : null)
            .build();
    }
}
