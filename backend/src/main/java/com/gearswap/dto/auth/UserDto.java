package com.gearswap.dto.auth;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserDto {
    private Long id;
    private String name;
    private String email;
    private String department;
    private String whatsappNumber;
    @JsonProperty("isEmailVerified")
    private boolean isEmailVerified;
    @JsonProperty("isCollegeVerified")
    private boolean isCollegeVerified;
    private String authProvider;
    private boolean profileComplete;
    private Integer reportCount;
    @JsonProperty("isFlagged")
    private Boolean isFlagged;
    private LocalDateTime createdAt;

    @JsonProperty("_id")
    public Long getMongoId() {
        return id;
    }
}
