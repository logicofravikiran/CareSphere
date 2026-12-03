package com.ravikiran.caresphere_backend.Model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDate;

@Entity
@Data
public class Payment {

    @Id
    private Integer payment_id;

    @ManyToOne(fetch= FetchType.LAZY)
    @JoinColumn(name="bill_id")
    private Bill bill;

    private LocalDate paid_at;
    private Integer amount;
    private String payment_method;
}
