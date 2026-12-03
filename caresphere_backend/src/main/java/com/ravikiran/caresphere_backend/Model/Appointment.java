package com.ravikiran.caresphere_backend.Model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Data
public class Appointment {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE,
            generator = "dep_generator")
    @SequenceGenerator(
            name = "dep_generator",
            sequenceName = "APPOINTMENT_ID_SEQ",
            allocationSize = 1
    )
    private Integer appointment_id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "patient_id")
    private Patient patient;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "doctor_id")
    private Doctor doctor;

    private LocalDateTime appointment_at;
    private String reason;
    private String status;
    private LocalDate created_at;

}
