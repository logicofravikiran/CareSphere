package com.ravikiran.caresphere_backend.Controller;

import com.ravikiran.caresphere_backend.Model.Payment;
import com.ravikiran.caresphere_backend.Service.PaymentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class PaymentController {

    @Autowired
    private PaymentService paymentService;

    @RequestMapping("/payments/{id}")
    public Payment findById(@PathVariable Integer id) {
        return paymentService.findById(id);
    }

    @RequestMapping("/payments")
    public List<Payment> findAll() {
        return paymentService.findAll();
    }
}
