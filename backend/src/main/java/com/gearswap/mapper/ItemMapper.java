package com.gearswap.mapper;

import com.gearswap.dto.item.ItemDto;
import com.gearswap.dto.item.OwnerSummaryDto;
import com.gearswap.model.Item;
import com.gearswap.model.User;
import org.springframework.stereotype.Component;

@Component
public class ItemMapper {

    public ItemDto toDto(Item item) {
        if (item == null) return null;

        User owner = item.getOwner();
        OwnerSummaryDto ownerSummary = owner == null
            ? null
            : OwnerSummaryDto.builder()
                .id(owner.getId())
                .name(owner.getName())
                .department(owner.getDepartment())
                .isCollegeVerified(owner.isCollegeVerified())
                .build();

        return ItemDto.builder()
            .id(item.getId())
            .title(item.getTitle())
            .description(item.getDescription())
            .category(item.getCategory())
            .listingType(item.getListingType())
            .price(item.getPrice())
            .department(item.getDepartment())
            .semester("Sem " + item.getSemester())
            .imageUrl(item.getImageUrl() != null ? item.getImageUrl() : "")
            .status(item.getStatus())
            .isUrgent(Boolean.TRUE.equals(item.getIsUrgent()))
            .ownerId(ownerSummary)
            .createdAt(item.getCreatedAt())
            .build();
    }
}
