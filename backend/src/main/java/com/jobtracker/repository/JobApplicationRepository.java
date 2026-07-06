package com.jobtracker.repository;

import com.jobtracker.model.ApplicationStatus;
import com.jobtracker.model.JobApplication;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface JobApplicationRepository extends JpaRepository<JobApplication, UUID> {

    // Fetch all jobs for a specific user (newest first)
    List<JobApplication> findAllByUserIdOrderByDateAppliedDesc(String userId);

    // Fetch a specific job ensuring it belongs to the logged-in user
    Optional<JobApplication> findByIdAndUserId(UUID id, String userId);

    // Used by the scheduled task to find applications needing reminders
    List<JobApplication> findAllByStatusAndLastUpdatedBefore(ApplicationStatus status, LocalDateTime timestamp);
}
