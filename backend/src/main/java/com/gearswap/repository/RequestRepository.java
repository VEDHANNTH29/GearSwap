package com.gearswap.repository;

import com.gearswap.model.Request;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface RequestRepository extends JpaRepository<Request, Long> {

    @EntityGraph(attributePaths = {"item", "requester", "owner"})
    List<Request> findByOwnerIdOrderByCreatedAtDesc(Long ownerId);

    @EntityGraph(attributePaths = {"item", "requester", "owner"})
    List<Request> findByRequesterIdOrderByCreatedAtDesc(Long requesterId);

    @Query("""
        SELECT r FROM Request r
        JOIN FETCH r.item
        JOIN FETCH r.requester
        JOIN FETCH r.owner
        WHERE r.id = :id
        """)
    Optional<Request> findByIdWithAssociations(@Param("id") Long id);

    boolean existsByItemIdAndRequesterIdAndStatus(Long itemId, Long requesterId, String status);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    void deleteByItemId(Long itemId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        DELETE FROM Request r
        WHERE r.requester.id = :userId
           OR r.owner.id = :userId
           OR r.item.id IN (SELECT i.id FROM Item i WHERE i.owner.id = :userId)
        """)
    void deleteAllByUserInvolved(@Param("userId") Long userId);
}
