package com.drug.common.util;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

public class PasswordUtil {

    private static final BCryptPasswordEncoder ENCODER = new BCryptPasswordEncoder();

    /**
     * 加密密码（BCrypt）
     */
    public static String encode(String rawPassword) {
        return ENCODER.encode(rawPassword);
    }

    /**
     * 校验密码
     */
    public static boolean matches(String rawPassword, String encodedPassword) {
        return ENCODER.matches(rawPassword, encodedPassword);
    }

    /**
     * 生成 BCrypt 哈希（命令行使用）
     * 用法: java -cp ... PasswordUtil Admin@123
     */
    public static void main(String[] args) {
        if (args.length == 0) {
            System.out.println("Usage: PasswordUtil <password>");
            return;
        }
        String raw = args[0];
        String encoded = encode(raw);
        System.out.println("Raw:      " + raw);
        System.out.println("BCrypt:   " + encoded);
        System.out.println("Verify:   " + matches(raw, encoded));
    }
}
