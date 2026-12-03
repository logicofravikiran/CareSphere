package com.ravikiran.caresphere_backend.Controller;

import com.ravikiran.caresphere_backend.Model.Prescription;
import com.ravikiran.caresphere_backend.Service.PrescriptionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class PrescriptionController {

    @Autowired
    private PrescriptionService prescriptionService;

    @RequestMapping("/prescriptions/{id}")
    public Prescription findById(@PathVariable Integer id){
        return prescriptionService.findById(id);
    }

    @RequestMapping("/prescriptions")
    public List<Prescription> findAll(){
        return prescriptionService.findAll();
    }

}
