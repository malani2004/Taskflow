package com.taskflow;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.taskflow.dto.TaskRequest;
import com.taskflow.model.TaskPriority;
import com.taskflow.model.TaskStatus;
import com.taskflow.repository.ProjectRepository;
import com.taskflow.repository.TaskRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TaskControllerIntegrationTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @Autowired TaskRepository taskRepository;
    @Autowired ProjectRepository projectRepository;

    @BeforeEach
    void setUp() {
        taskRepository.deleteAll();
        projectRepository.deleteAll();
    }

    // ── CREATE ──────────────────────────────────────────────────────────────

    @Test
    void createTask_validRequest_returns201() throws Exception {
        TaskRequest req = TaskRequest.builder()
                .title("Write unit tests")
                .description("Cover all service methods")
                .status(TaskStatus.TODO)
                .priority(TaskPriority.HIGH)
                .dueDate(LocalDate.now().plusDays(3))
                .build();

        mockMvc.perform(post("/api/tasks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.title").value("Write unit tests"))
                .andExpect(jsonPath("$.status").value("TODO"))
                .andExpect(jsonPath("$.priority").value("HIGH"));
    }

    @Test
    void createTask_missingTitle_returns422() throws Exception {
        TaskRequest req = TaskRequest.builder()
                .status(TaskStatus.TODO)
                .priority(TaskPriority.MEDIUM)
                .build();

        mockMvc.perform(post("/api/tasks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.status").value(422))
                .andExpect(jsonPath("$.message.title").exists());
    }

    @Test
    void createTask_missingStatus_returns422() throws Exception {
        TaskRequest req = TaskRequest.builder()
                .title("No status task")
                .priority(TaskPriority.LOW)
                .build();

        mockMvc.perform(post("/api/tasks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.message.status").exists());
    }

    // ── READ ─────────────────────────────────────────────────────────────────

    @Test
    void getTask_existingId_returns200() throws Exception {
        // Create first
        TaskRequest req = buildTask("Read test task", TaskStatus.DOING, TaskPriority.LOW);
        String response = mockMvc.perform(post("/api/tasks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andReturn().getResponse().getContentAsString();

        long id = objectMapper.readTree(response).get("id").asLong();

        mockMvc.perform(get("/api/tasks/" + id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Read test task"));
    }

    @Test
    void getTask_nonExistentId_returns404() throws Exception {
        mockMvc.perform(get("/api/tasks/99999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void listTasks_filterByStatus_returnsOnlyMatching() throws Exception {
        mockMvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(buildTask("Task A", TaskStatus.TODO, TaskPriority.HIGH))));
        mockMvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(buildTask("Task B", TaskStatus.DONE, TaskPriority.LOW))));

        mockMvc.perform(get("/api/tasks?status=TODO"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.content[0].title").value("Task A"));
    }

    @Test
    void listTasks_pagination_works() throws Exception {
        for (int i = 1; i <= 5; i++) {
            mockMvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(buildTask("Task " + i, TaskStatus.TODO, TaskPriority.MEDIUM))));
        }

        mockMvc.perform(get("/api/tasks?page=0&size=2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(2)))
                .andExpect(jsonPath("$.totalElements").value(5))
                .andExpect(jsonPath("$.totalPages").value(3));
    }

    // ── UPDATE ───────────────────────────────────────────────────────────────

    @Test
    void updateTask_validRequest_returns200() throws Exception {
        TaskRequest req = buildTask("Original", TaskStatus.TODO, TaskPriority.LOW);
        String response = mockMvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
                .andReturn().getResponse().getContentAsString();
        long id = objectMapper.readTree(response).get("id").asLong();

        TaskRequest update = buildTask("Updated title", TaskStatus.DONE, TaskPriority.HIGH);
        mockMvc.perform(put("/api/tasks/" + id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(update)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Updated title"))
                .andExpect(jsonPath("$.status").value("DONE"));
    }

    @Test
    void updateTask_nonExistentId_returns404() throws Exception {
        TaskRequest req = buildTask("Ghost", TaskStatus.TODO, TaskPriority.LOW);
        mockMvc.perform(put("/api/tasks/99999")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isNotFound());
    }

    // ── DELETE ───────────────────────────────────────────────────────────────

    @Test
    void deleteTask_existingId_returns204() throws Exception {
        TaskRequest req = buildTask("Delete me", TaskStatus.TODO, TaskPriority.LOW);
        String response = mockMvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
                .andReturn().getResponse().getContentAsString();
        long id = objectMapper.readTree(response).get("id").asLong();

        mockMvc.perform(delete("/api/tasks/" + id))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/tasks/" + id))
                .andExpect(status().isNotFound());
    }

    @Test
    void deleteTask_nonExistentId_returns404() throws Exception {
        mockMvc.perform(delete("/api/tasks/99999"))
                .andExpect(status().isNotFound());
    }

    // ── HELPERS ──────────────────────────────────────────────────────────────

    private TaskRequest buildTask(String title, TaskStatus status, TaskPriority priority) {
        return TaskRequest.builder()
                .title(title)
                .status(status)
                .priority(priority)
                .build();
    }
}
