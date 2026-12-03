package com.ravikiran.caresphere_backend.Controller;

import com.ravikiran.caresphere_backend.Model.Medical_Record;
import com.ravikiran.caresphere_backend.Service.MedicalRecordService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class MedicalRecordController {

    @Autowired
    private MedicalRecordService medicalRecordService;

    @RequestMapping("/medical-records/{id}")
    public Medical_Record findById(@PathVariable Integer id) {
        return medicalRecordService.findById(id);
    }

    @RequestMapping("/medical-records")
    public List<Medical_Record> findAll() {
        return medicalRecordService.findAll();
    }
}
