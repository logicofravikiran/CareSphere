package com.ravikiran.caresphere_backend.Repo;

import com.ravikiran.caresphere_backend.Model.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PaymentRepo extends JpaRepository<Payment, Integer> {
}
