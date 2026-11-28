package com.gearswap.repository;

import com.gearswap.model.Item;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ItemRepository extends JpaRepository<Item, Long>, JpaSpecificationExecutor<Item> {

    @Override
    @EntityGraph(attributePaths = {"owner"})
    Page<Item> findAll(Specification<Item> spec, Pageable pageable);

    @EntityGraph(attributePaths = {"owner"})
    List<Item> findByOwnerIdOrderByCreatedAtDesc(Long ownerId);

    @Query("SELECT i FROM Item i JOIN FETCH i.owner WHERE i.id = :id")
    Optional<Item> findByIdWithOwner(@Param("id") Long id);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE Item i
        SET i.status = 'Requested'
        WHERE i.id = :itemId
          AND i.status = 'Available'
          AND i.owner.id <> :requesterId
        """)
    int reserveItemAtomically(@Param("itemId") Long itemId, @Param("requesterId") Long requesterId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE Item i
        SET i.status = :status
        WHERE i.id = :itemId
          AND i.owner.id = :ownerId
        """)
    int updateStatusByOwner(
        @Param("itemId") Long itemId,
        @Param("ownerId") Long ownerId,
        @Param("status") String status
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM Item i WHERE i.owner.id = :ownerId")
    void deleteAllByOwnerId(@Param("ownerId") Long ownerId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE Item i
        SET i.status = 'Available'
        WHERE i.owner.id <> :requesterId
          AND i.status = 'Requested'
          AND EXISTS (
              SELECT r.id FROM Request r
              WHERE r.item.id = i.id
                AND r.requester.id = :requesterId
                AND r.status IN ('Pending', 'Approved')
          )
        """)
    int releaseItemsRequestedByUser(@Param("requesterId") Long requesterId);
}
