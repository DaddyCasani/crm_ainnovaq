package com.ainnovaq.crm.deliverables;

import com.ainnovaq.crm.contractedservices.ContractedServiceService;
import com.ainnovaq.crm.customers.CustomerService;
import com.ainnovaq.crm.deliverables.dto.UpdateDeliverableRequest;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Edit / delete of a deliverable's file, with the repository mocked: no database.
 * SENT and SIGNED cannot be rewritten or removed: they are what the client already received.
 */
class DeliverableCrudTests {

    private static final long ID = 7L;
    private static final long SERVICE_ID = 10L;

    private final DeliverableRepository repository = mock(DeliverableRepository.class);
    private final DeliverableService service = new DeliverableService(
            repository, mock(ContractedServiceService.class), mock(CustomerService.class));

    private Deliverable stored(DeliverableStatus status) {
        Deliverable entity = new Deliverable(
                SERVICE_ID, DeliverableType.CAD_PLAN, "plano.dwg", "https://drive.google.com/file/d/abc/view");
        entity.setStatus(status);
        when(repository.findById(ID)).thenReturn(Optional.of(entity));
        when(repository.saveAndFlush(any())).thenAnswer(invocation -> invocation.getArgument(0));
        return entity;
    }

    @Test
    void pendingDeliverableCanBeRenamed() {
        stored(DeliverableStatus.PENDING_GENERATION);

        var updated = service.update(ID, new UpdateDeliverableRequest(
                DeliverableType.OTHER, "nuevo.pdf", "https://drive.google.com/file/d/xyz/view"));

        assertThat(updated.fileName()).isEqualTo("nuevo.pdf");
        assertThat(updated.type()).isEqualTo(DeliverableType.OTHER);
        assertThat(updated.fileUrl()).isEqualTo("https://drive.google.com/file/d/xyz/view");
    }

    @Test
    void sentDeliverableCannotBeEdited() {
        stored(DeliverableStatus.SENT);

        assertThatThrownBy(() -> service.update(ID, new UpdateDeliverableRequest(
                DeliverableType.CAD_PLAN, "x.dwg", "https://drive.google.com/file/d/x/view")))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void pendingDeliverableCanBeDeleted() {
        stored(DeliverableStatus.IN_REVIEW);

        service.delete(ID);

        verify(repository).delete(any(Deliverable.class));
    }

    @Test
    void signedDeliverableCannotBeDeleted() {
        stored(DeliverableStatus.SIGNED);

        assertThatThrownBy(() -> service.delete(ID))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
        verify(repository, never()).delete(any());
    }

    @Test
    void unknownDeliverableIs404() {
        when(repository.findById(ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.update(ID, new UpdateDeliverableRequest(
                DeliverableType.CAD_PLAN, "x.dwg", "https://drive.google.com/file/d/x/view")))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.NOT_FOUND);
    }
}
