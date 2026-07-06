package com.jobtracker.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobtracker.model.ApplicationStatus;
import com.jobtracker.model.JobApplication;
import com.jobtracker.repository.JobApplicationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class JobApplicationService {

    @Autowired
    private JobApplicationRepository repository;

    @Autowired
    private JavaMailSender mailSender;

    @Value("${gemini.api.key}")
    private String geminiApiKey;

    @Value("${spring.mail.username:noreply@jobtracker.com}")
    private String fromEmail;

    // --- CRUD Operations ---

    public List<JobApplication> getAllJobsForUser(String userId) {
        return repository.findAllByUserIdOrderByDateAppliedDesc(userId);
    }

    public JobApplication addJobApplication(JobApplication jobApplication, String userId) {
        jobApplication.setUserId(userId);
        return repository.save(jobApplication);
    }

    public JobApplication updateJobApplication(UUID id, JobApplication updatedJob, String userId) {
        JobApplication existingJob = repository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new RuntimeException("Job Application not found or unauthorized"));

        existingJob.setCompanyName(updatedJob.getCompanyName());
        existingJob.setRole(updatedJob.getRole());
        existingJob.setDateApplied(updatedJob.getDateApplied());
        existingJob.setStatus(updatedJob.getStatus());
        existingJob.setJobDescription(updatedJob.getJobDescription());
        existingJob.setNotes(updatedJob.getNotes());

        return repository.save(existingJob);
    }

    public void deleteJobApplication(UUID id, String userId) {
        JobApplication existingJob = repository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new RuntimeException("Job Application not found or unauthorized"));
        repository.delete(existingJob);
    }

    // --- Email Reminder ---

    @Scheduled(cron = "0 0 9 * * *")
    public void sendFollowUpReminders() {
        LocalDateTime sevenDaysAgo = LocalDateTime.now().minusDays(7);
        List<JobApplication> applicationsToFollowUp = repository.findAllByStatusAndLastUpdatedBefore(
                ApplicationStatus.APPLIED, sevenDaysAgo);

        for (JobApplication app : applicationsToFollowUp) {
            System.out.println("Sending reminder for " + app.getCompanyName());

            // NOTE: In a real app setup, we would fetch the user's email via Supabase Admin
            // API or local db.
            // For now, we simulate sending the email to a placeholder based on the userId.
            String mockUserEmail = "user_" + app.getUserId() + "@example.com";

            SimpleMailMessage email = new SimpleMailMessage();
            email.setFrom(fromEmail);
            email.setTo(mockUserEmail);
            email.setSubject("Follow up on your application at " + app.getCompanyName());
            email.setText("Hi,\n\nYou applied for the " + app.getRole() + " role at " + app.getCompanyName() +
                    " over 7 days ago and the status is still APPLIED.\n" +
                    "Consider sending a follow-up email to the recruiter.\n\n" +
                    "Best,\nSmart Job Tracker");

            try {
                mailSender.send(email);
                System.out.println("Email sent successfully to " + mockUserEmail);
            } catch (Exception e) {
                System.err.println("Failed to send email: " + e.getMessage());
            }
        }
    }

    // --- Gemini Resume Matcher ---

    public String matchResumeToJob(String resume, String jobDescription) {
        try {
            HttpClient client = HttpClient.newHttpClient();

            String prompt = "Compare this resume and job description. Give a match percentage, " +
                    "list matching skills, list missing skills, and give 3 specific suggestions " +
                    "to improve the resume for this role. Format the response clearly with sections.\\n\\n" +
                    "Resume:\\n" + resume.replace("\n", "\\n").replace("\"", "\\\"") + "\\n\\n" +
                    "Job Description:\\n" + jobDescription.replace("\n", "\\n").replace("\"", "\\\"");

            String requestBody = "{" +
                    "\"contents\": [{" +
                    "  \"parts\":[{\"text\": \"" + prompt + "\"}]" +
                    "}]" +
                    "}";

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(new URI(
                            "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key="
                                    + geminiApiKey))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(requestBody))
                    .build();

            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());

            System.out.println("Gemini Response: " + response.body());

            if (response.statusCode() != 200) {
                return response.body();
            }

            // Parse Gemini JSON response
            ObjectMapper mapper = new ObjectMapper();
            JsonNode rootNode = mapper.readTree(response.body());
            JsonNode candidates = rootNode.path("candidates");

            if (candidates.isArray() && !candidates.isEmpty()) {
                JsonNode textNode = candidates.path(0).path("content").path("parts").path(0).path("text");
                if (!textNode.isMissingNode() && !textNode.isNull()) {
                    return textNode.asText();
                }
            }
            return response.body();

        } catch (Exception e) {
            e.printStackTrace();
            return "Error calling Gemini API: " + e.getMessage();
        }
    }

    // --- Export CSV ---

    public String exportJobsToCsv(String userId) {
        List<JobApplication> jobs = getAllJobsForUser(userId);

        StringBuilder csv = new StringBuilder();
        csv.append("Company,Role,Date Applied,Status,Notes\n");

        for (JobApplication job : jobs) {
            csv.append(escapeCsv(job.getCompanyName())).append(",")
                    .append(escapeCsv(job.getRole())).append(",")
                    .append(job.getDateApplied()).append(",")
                    .append(job.getStatus().name()).append(",")
                    .append(escapeCsv(job.getNotes())).append("\n");
        }

        return csv.toString();
    }

    private String escapeCsv(String data) {
        if (data == null) {
            return "";
        }
        String escapedData = data.replaceAll("\\R", " ");
        if (data.contains(",") || data.contains("\"") || data.contains("'")) {
            data = data.replace("\"", "\"\"");
            escapedData = "\"" + data + "\"";
        }
        return escapedData;
    }
}
