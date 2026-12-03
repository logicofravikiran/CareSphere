package com.ravikiran.caresphere_backend.Model;

import jakarta.persistence.*;
import lombok.Data;

@Data
@Entity
public class Department {

    @Id
    @GeneratedValue(
            strategy = GenerationType.SEQUENCE,
            generator = "dep_generator"
    )
    @SequenceGenerator(
            name = "dep_generator",
            sequenceName = "DEP_ID_SEQ",
            allocationSize = 1
    )
    @Column(name="DEPARTMENT_ID")
    private Integer department_id;
    private String department_name;
    private Integer parent_department_id;
    private String phone;
    private char is_active;
    private String location;
}
