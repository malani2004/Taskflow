package com.taskflow.service;

import com.taskflow.dto.PagedResponse;
import com.taskflow.dto.TaskRequest;
import com.taskflow.dto.TaskResponse;
import com.taskflow.exception.ResourceNotFoundException;
import com.taskflow.model.Task;
import com.taskflow.model.TaskPriority;
import com.taskflow.model.TaskStatus;
import com.taskflow.repository.ProjectRepository;
import com.taskflow.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class TaskService {

    private final TaskRepository taskRepository;
    private final ProjectRepository projectRepository;

    @Transactional(readOnly = true)
    public PagedResponse<TaskResponse> getTasks(
            TaskStatus status,
            TaskPriority priority,
            Long projectId,
            String sortBy,
            String sortDir,
            int page,
            int size
    ) {
        Sort.Direction direction = "desc".equalsIgnoreCase(sortDir) ? Sort.Direction.DESC : Sort.Direction.ASC;
        String sortField = switch (sortBy == null ? "createdAt" : sortBy) {
            case "dueDate" -> "dueDate";
            case "priority" -> "priority";
            case "title" -> "title";
            default -> "createdAt";
        };

        Pageable pageable = PageRequest.of(page, size, Sort.by(direction, sortField));
        Page<Task> taskPage = taskRepository.findAllWithFilters(status, priority, projectId, pageable);
        Page<TaskResponse> responsePage = taskPage.map(TaskResponse::from);
        return PagedResponse.from(responsePage);
    }

    @Transactional(readOnly = true)
    public TaskResponse getTask(Long id) {
        Task task = findTaskOrThrow(id);
        return TaskResponse.from(task);
    }

    public TaskResponse createTask(TaskRequest req) {
        Task task = Task.builder()
                .title(req.getTitle())
                .description(req.getDescription())
                .status(req.getStatus())
                .priority(req.getPriority())
                .dueDate(req.getDueDate())
                .build();

        if (req.getProjectId() != null) {
            task.setProject(projectRepository.findById(req.getProjectId())
                    .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + req.getProjectId())));
        }

        return TaskResponse.from(taskRepository.save(task));
    }

    public TaskResponse updateTask(Long id, TaskRequest req) {
        Task task = findTaskOrThrow(id);

        task.setTitle(req.getTitle());
        task.setDescription(req.getDescription());
        task.setStatus(req.getStatus());
        task.setPriority(req.getPriority());
        task.setDueDate(req.getDueDate());

        if (req.getProjectId() != null) {
            task.setProject(projectRepository.findById(req.getProjectId())
                    .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + req.getProjectId())));
        } else {
            task.setProject(null);
        }

        return TaskResponse.from(taskRepository.save(task));
    }

    public void deleteTask(Long id) {
        if (!taskRepository.existsById(id)) {
            throw new ResourceNotFoundException("Task not found with id: " + id);
        }
        taskRepository.deleteById(id);
    }

    private Task findTaskOrThrow(Long id) {
        return taskRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found with id: " + id));
    }
}
