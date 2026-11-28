package com.gearswap.dto.auth;

import lombok.Data;

@Data
public class CompleteProfileRequest {
    private String department;
    private String whatsappNumber;
}
