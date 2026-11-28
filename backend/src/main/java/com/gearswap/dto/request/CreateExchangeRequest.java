package com.gearswap.dto.request;

import lombok.Data;

@Data
public class CreateExchangeRequest {
    private Object itemId;
    private String message;
    private String meetupSpot;
    private String returnDate;
}
