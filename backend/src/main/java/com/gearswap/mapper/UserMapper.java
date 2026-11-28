package com.gearswap.mapper;

import com.gearswap.dto.auth.UserDto;
import com.gearswap.model.User;
import org.springframework.stereotype.Component;

@Component
public class UserMapper {

    public UserDto toDto(User user) {
        if (user == null) return null;
        return UserDto.builder()
            .id(user.getId())
            .name(user.getName())
            .email(user.getEmail())
            .department(user.getDepartment())
            .whatsappNumber(user.getWhatsappNumber())
            .isEmailVerified(user.isEmailVerified())
            .isCollegeVerified(user.isCollegeVerified())
            .authProvider(user.getAuthProvider())
            .profileComplete(isProfileComplete(user))
            .reportCount(user.getReportCount() != null ? user.getReportCount() : 0)
            .isFlagged(Boolean.TRUE.equals(user.getIsFlagged()))
            .createdAt(user.getCreatedAt())
            .build();
    }

    public static boolean isProfileComplete(User user) {
        return user != null
            && user.getDepartment() != null && !user.getDepartment().isBlank()
            && user.getWhatsappNumber() != null && !user.getWhatsappNumber().isBlank();
    }
}
