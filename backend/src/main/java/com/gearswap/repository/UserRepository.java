package com.gearswap.repository;

import com.gearswap.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE User u
        SET u.reportCount = COALESCE(u.reportCount, 0) + 1,
            u.isFlagged = CASE
                WHEN COALESCE(u.reportCount, 0) + 1 >= 3 THEN true
                ELSE COALESCE(u.isFlagged, false)
            END
        WHERE u.id = :userId
        """)
    int incrementReportCountAndFlag(@Param("userId") Long userId);
}
