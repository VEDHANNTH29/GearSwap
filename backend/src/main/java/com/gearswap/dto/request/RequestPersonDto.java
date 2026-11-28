package com.gearswap.dto.request;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RequestPersonDto {
    private Long id;
    private String name;
    private String department;
    @JsonProperty("isCollegeVerified")
    private boolean isCollegeVerified;

    @JsonInclude(JsonInclude.Include.NON_NULL)
    private String whatsappNumber;

    @JsonProperty("_id")
    public Long getMongoId() {
        return id;
    }
}
