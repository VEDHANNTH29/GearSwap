package com.gearswap.repository;

import com.gearswap.model.TrustReport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Set;

public interface TrustReportRepository extends JpaRepository<TrustReport, Long> {

    boolean existsByReporterIdAndRequestId(Long reporterId, Long requestId);

    @Query("SELECT r.requestId FROM TrustReport r WHERE r.reporterId = :reporterId")
    Set<Long> findReportedRequestIdsByReporterId(@Param("reporterId") Long reporterId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM TrustReport tr WHERE tr.reporterId = :userId OR tr.targetUserId = :userId")
    void deleteAllByUserId(@Param("userId") Long userId);
}
