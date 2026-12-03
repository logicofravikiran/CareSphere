package com.ravikiran.caresphere_backend.Model;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Data
public class Room {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE,
    generator = "dep_generator")
    @SequenceGenerator(
            name = "dep_generator",
            sequenceName = "ROOM_ID_SEQ",
            allocationSize = 1
    )
    private Integer room_id;
    private String room_number;
    private String room_type;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name="department_id")
    private Department department;

    private Integer daily_rate;
    private Integer floor_no;
    private String room_status;
}
