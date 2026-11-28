package com.gearswap.service;

import com.gearswap.exception.ResourceNotFoundException;
import com.gearswap.repository.ItemRepository;
import com.gearswap.repository.RequestRepository;
import com.gearswap.repository.TrustReportRepository;
import com.gearswap.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final RequestRepository requestRepository;
    private final ItemRepository itemRepository;
    private final TrustReportRepository trustReportRepository;

    @Transactional
    public void deleteCurrentUser(Long userId) {
        if (!userRepository.existsById(userId)) {
            throw new ResourceNotFoundException("User account not found.");
        }

        trustReportRepository.deleteAllByUserId(userId);
        itemRepository.releaseItemsRequestedByUser(userId);
        requestRepository.deleteAllByUserInvolved(userId);
        itemRepository.deleteAllByOwnerId(userId);
        userRepository.deleteById(userId);
    }
}
