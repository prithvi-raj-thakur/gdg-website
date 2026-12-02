package com.example.backend.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ParticipantRegisterRequest(
    @NotBlank(message = "Full name is required")
    @Size(max = 120, message = "Full name must be at most 120 characters")
    String fullName,

    @NotBlank(message = "Email address is required")
    @Email(message = "Please enter a valid email address")
    @Size(max = 255, message = "Email must be at most 255 characters")
    String email,

    @NotBlank(message = "Department / Branch is required")
    @Size(max = 80, message = "Department must be at most 80 characters")
    String department,

    @NotBlank(message = "College year is required")
    @Size(max = 40, message = "College year must be at most 40 characters")
    String collegeYear,

    @NotBlank(message = "Password is required")
    @Size(min = 8, max = 128, message = "Password must be at least 8 characters")
    String password,

    @AssertTrue(message = "You must agree to the GDG Community Code of Conduct")
    boolean agreedCodeOfConduct
) {}

