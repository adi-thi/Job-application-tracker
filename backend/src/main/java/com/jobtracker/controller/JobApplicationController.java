package com.jobtracker.controller;

import com.jobtracker.model.JobApplication;
import com.jobtracker.service.JobApplicationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/jobs")
@CrossOrigin(origins = "${frontend.url:http://localhost:5500}") // Will be overridden in application.properties for Netlify
public class JobApplicationController {

    @Autowired
    private JobApplicationService service;

    // We use Principal to get the authenticated user's ID (which we will configure our JWT filter to populate)
    
    @GetMapping
    public ResponseEntity<List<JobApplication>> getAllJobs(Principal principal) {
        String userId = principal.getName();
        return ResponseEntity.ok(service.getAllJobsForUser(userId));
    }

    @PostMapping
    public ResponseEntity<JobApplication> addJobApplication(@RequestBody JobApplication jobApplication, Principal principal) {
        String userId = principal.getName();
        return ResponseEntity.status(HttpStatus.CREATED).body(service.addJobApplication(jobApplication, userId));
    }

    @PutMapping("/{id}")
    public ResponseEntity<JobApplication> updateJobApplication(@PathVariable UUID id, @RequestBody JobApplication jobApplication, Principal principal) {
        String userId = principal.getName();
        return ResponseEntity.ok(service.updateJobApplication(id, jobApplication, userId));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteJobApplication(@PathVariable UUID id, Principal principal) {
        String userId = principal.getName();
        service.deleteJobApplication(id, userId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/export/csv")
    public ResponseEntity<String> exportToCsv(Principal principal) {
        String userId = principal.getName();
        String csvData = service.exportJobsToCsv(userId);
        
        HttpHeaders headers = new HttpHeaders();
        // Sets the response to download a file named job_applications.csv
        headers.set(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=job_applications.csv");
        headers.setContentType(MediaType.TEXT_PLAIN);
        
        return new ResponseEntity<>(csvData, headers, HttpStatus.OK);
    }

    @PostMapping("/match")
    public ResponseEntity<String> matchResume(@RequestBody Map<String, String> payload) {
        String resume = payload.get("resume");
        String jobDescription = payload.get("jobDescription");
        
        if (resume == null || jobDescription == null) {
            return ResponseEntity.badRequest().body("{\"error\": \"resume and jobDescription are required\"}");
        }
        
        return ResponseEntity.ok(service.matchResumeToJob(resume, jobDescription));
    }
}
