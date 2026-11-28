package com.gearswap.dto.item;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ItemListResponse {
    private boolean success;
    private List<ItemDto> items;
    private PaginationDto pagination;
}
