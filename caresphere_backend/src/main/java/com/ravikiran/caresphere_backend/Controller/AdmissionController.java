package com.ravikiran.caresphere_backend.Controller;

import com.ravikiran.caresphere_backend.Model.Admission;
import com.ravikiran.caresphere_backend.Service.AdmissionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class AdmissionController {

    @Autowired
    private AdmissionService admissionService;

    @RequestMapping("/admissions/{id}")
    public Admission findById(@PathVariable Integer id) {
        return admissionService.findById(id);
    }

    @RequestMapping("/admissions")
    public List<Admission> findAll() {
        return admissionService.findAll();
    }
}
