package com.ravikiran.caresphere_backend.Model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDate;

@Entity
@Data
public class Admission {

    @Id
    private Integer admission_id;

    @ManyToOne(fetch= FetchType.LAZY)
    @JoinColumn(name="patient_id")
    private Patient patient;

    @ManyToOne(fetch= FetchType.LAZY)
    @JoinColumn(name="room_id")
    private Room room;

    private LocalDate admitted_at;
    private LocalDate discharged_at;

    @ManyToOne(fetch= FetchType.LAZY)
    @JoinColumn(name="admitting_doctor_id")
    private Doctor doctor;

    private String admission_reason;
    private String admission_status;
}
