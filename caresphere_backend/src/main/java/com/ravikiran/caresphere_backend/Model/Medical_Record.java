package com.ravikiran.caresphere_backend.Model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NonNull;

import java.time.LocalDate;

@Entity
@Data
public class Medical_Record {

    @Id
    private Integer record_id;

    @OneToOne(fetch= FetchType.LAZY)
    @JoinColumn(name="appointment_id")
    private Appointment appointment;

    private String diagnosis;
    private String symptoms;
    private String treatment_notes;
    private LocalDate recorded_at;
    private LocalDate follow_up_date;
}
