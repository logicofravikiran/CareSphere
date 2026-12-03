package com.ravikiran.caresphere_backend.Service;

import com.ravikiran.caresphere_backend.Model.Payment;
import com.ravikiran.caresphere_backend.Repo.PaymentRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.w3c.dom.stylesheets.LinkStyle;

import java.util.List;

@Service
public class PaymentService {

    @Autowired
    private PaymentRepo paymentRepo;

    public Payment findById(Integer id) {
        return paymentRepo.findById(id).orElse(null);
    }
    public List<Payment> findAll() {
        return paymentRepo.findAll();
    }
}
