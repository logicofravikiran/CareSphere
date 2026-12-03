package com.ravikiran.caresphere_backend.Model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

@Entity
@Data
public class Doctor {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE,
    generator = "dep_generator")
    @SequenceGenerator(
            name = "dep_generator",
            sequenceName = "DOC_ID_SEQ",
            allocationSize = 1
    )
    @Column(name="DOCTOR_ID")
    private Integer doctor_id;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "department_id")
    private Department department;
    private String first_name;
    private String last_name;
    private String speciality;
    private String email;
    private LocalDateTime hire_date;
    private Integer consultation_fee;
    private Character is_active;
}
