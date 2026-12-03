package com.ravikiran.caresphere_backend.Model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDate;

@Entity
@Data
public class Patient {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE,
    generator = "dep_generator")
    @SequenceGenerator(
            name = "dep_generator",
            sequenceName = "PAT_ID_SEQ",
            allocationSize = 1
    )
    @Column(name="patient_id")
    private Integer patient_id;
    private String first_name;
    private String last_name;
    private LocalDate date_of_birth;
    private String gender;
    private String phone;
    private String email;
    private String city;
    private LocalDate registered_at;
    private String emergency_contact;
}
