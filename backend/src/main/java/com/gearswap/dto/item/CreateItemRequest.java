package com.gearswap.dto.item;

import lombok.Data;

@Data
public class CreateItemRequest {
    private String title;
    private String description;
    private String category;
    private String listingType;
    private Object price;
    private String department;
    private Object semester;
    private String imageUrl;
    private Boolean isUrgent;
}
