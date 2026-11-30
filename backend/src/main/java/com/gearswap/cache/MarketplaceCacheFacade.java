package com.gearswap.cache;

import com.gearswap.config.CacheConfig;
import com.gearswap.dto.item.ItemListResponse;
import com.gearswap.service.ItemService;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Component;

/**
 * Controller-facing caching facade for marketplace reads and invalidation,
 * keeping core service business logic untouched.
 */
@Component
@RequiredArgsConstructor
public class MarketplaceCacheFacade {

    private final ItemService itemService;

    @Cacheable(
        cacheNames = CacheConfig.MARKETPLACE_ITEMS_CACHE,
        key = "T(String).format('%s|%s|%s|%s|%s|%s|%s|%s', #category, #listingType, #department, #semester, #search, #urgentOnly, #page, #limit)"
    )
    public ItemListResponse getMarketplaceItems(
        String category,
        String listingType,
        String department,
        String semester,
        String search,
        Boolean urgentOnly,
        String page,
        String limit
    ) {
        return itemService.getMarketplaceItems(
            category,
            listingType,
            department,
            semester,
            search,
            urgentOnly,
            page,
            limit
        );
    }

    @CacheEvict(cacheNames = CacheConfig.MARKETPLACE_ITEMS_CACHE, allEntries = true)
    public void evictMarketplaceItems() {
        // Handled by Spring CacheEvict
    }

    @CacheEvict(
        cacheNames = {
            CacheConfig.USER_PRINCIPALS_CACHE,
            CacheConfig.USER_PRINCIPALS_BY_EMAIL_CACHE
        },
        allEntries = true
    )
    public void evictUserPrincipals() {
        // Handled by Spring CacheEvict
    }
}
