package com.example.backend.service;

import com.example.backend.config.AppProperties;
import com.example.backend.exception.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.UUID;

@Service
public class CloudinaryService {

    private static final Logger log = LoggerFactory.getLogger(CloudinaryService.class);
    private static final long MAX_FILE_BYTES = 5L * 1024L * 1024L;
    private static final Set<String> ALLOWED_TYPES = Set.of(
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
        "image/gif"
    );

    private final AppProperties appProperties;
    private final RestClient restClient;

    public CloudinaryService(AppProperties appProperties) {
        this.appProperties = appProperties;
        this.restClient = RestClient.create();
    }

    public boolean isConfigured() {
        AppProperties.Cloudinary cfg = appProperties.getCloudinary();
        return cfg.getCloudName() != null && !cfg.getCloudName().isBlank()
            && cfg.getApiKey() != null && !cfg.getApiKey().isBlank()
            && cfg.getApiSecret() != null && !cfg.getApiSecret().isBlank();
    }

    public String uploadAvatar(UUID userId, MultipartFile file) {
        if (!isConfigured()) {
            throw new ApiException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "CLOUDINARY_NOT_CONFIGURED",
                "Cloudinary is not configured yet. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET."
            );
        }

        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "EMPTY_FILE", "Please select an image file to upload.");
        }

        if (file.getSize() > MAX_FILE_BYTES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "FILE_TOO_LARGE", "Avatar image must be 5 MB or smaller.");
        }

        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase() : "";
        if (!ALLOWED_TYPES.contains(contentType)) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "INVALID_IMAGE_TYPE",
                "Please upload a JPG, PNG, WebP, or GIF image."
            );
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "FILE_READ_ERROR", "Could not read the uploaded image.");
        }

        AppProperties.Cloudinary cfg = appProperties.getCloudinary();
        String timestamp = String.valueOf(Instant.now().getEpochSecond());
        String publicId = "user_" + userId;
        String folder = cfg.getFolder() != null && !cfg.getFolder().isBlank()
            ? cfg.getFolder().trim()
            : "gdg-nsec/avatars";

        TreeMap<String, String> paramsToSign = new TreeMap<>();
        paramsToSign.put("folder", folder);
        paramsToSign.put("invalidate", "true");
        paramsToSign.put("overwrite", "true");
        paramsToSign.put("public_id", publicId);
        paramsToSign.put("timestamp", timestamp);

        String signature = signParams(paramsToSign, cfg.getApiSecret());
        String originalFilename = file.getOriginalFilename() != null && !file.getOriginalFilename().isBlank()
            ? file.getOriginalFilename()
            : "avatar.jpg";

        ByteArrayResource resource = new ByteArrayResource(bytes) {
            @Override
            public String getFilename() {
                return originalFilename;
            }
        };

        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", resource);
        body.add("api_key", cfg.getApiKey());
        body.add("timestamp", timestamp);
        body.add("folder", folder);
        body.add("public_id", publicId);
        body.add("overwrite", "true");
        body.add("invalidate", "true");
        body.add("signature", signature);

        String uploadUrl = "https://api.cloudinary.com/v1_1/" + cfg.getCloudName().trim() + "/image/upload";

        try {
            Map<String, Object> response = restClient.post()
                .uri(uploadUrl)
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(body)
                .retrieve()
                .body(new ParameterizedTypeReference<>() {});

            if (response == null || response.get("secure_url") == null) {
                throw new ApiException(
                    HttpStatus.BAD_GATEWAY,
                    "CLOUDINARY_UPLOAD_FAILED",
                    "Cloudinary did not return an image URL."
                );
            }
            return response.get("secure_url").toString();
        } catch (RestClientResponseException ex) {
            log.error("Cloudinary returned {} for user {}: {}", ex.getStatusCode(), userId, ex.getResponseBodyAsString());
            throw new ApiException(
                HttpStatus.BAD_GATEWAY,
                "CLOUDINARY_UPLOAD_FAILED",
                "Cloudinary upload failed (" + ex.getStatusCode() + "). Check your Cloudinary credentials."
            );
        } catch (RestClientException ex) {
            log.error("Cloudinary upload error for user {}", userId, ex);
            throw new ApiException(
                HttpStatus.BAD_GATEWAY,
                "CLOUDINARY_UPLOAD_FAILED",
                "Could not connect to Cloudinary (" + ex.getMostSpecificCause().getMessage() + ")."
            );
        }
    }

    private String signParams(TreeMap<String, String> sortedParams, String apiSecret) {
        StringBuilder sb = new StringBuilder();
        for (Map.Entry<String, String> entry : sortedParams.entrySet()) {
            if (!sb.isEmpty()) {
                sb.append('&');
            }
            sb.append(entry.getKey()).append('=').append(entry.getValue());
        }
        sb.append(apiSecret);

        try {
            MessageDigest sha1 = MessageDigest.getInstance("SHA-1");
            byte[] digest = sha1.digest(sb.toString().getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(digest.length * 2);
            for (byte b : digest) {
                hex.append(Character.forDigit((b >> 4) & 0xF, 16));
                hex.append(Character.forDigit(b & 0xF, 16));
            }
            return hex.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-1 algorithm not available", e);
        }
    }
}
