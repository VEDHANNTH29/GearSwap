package com.gearswap.exception;

import lombok.Getter;

@Getter
public class OtpRequiredException extends RuntimeException {

    private final String email;

    public OtpRequiredException(String message, String email) {
        super(message);
        this.email = email;
    }
}
