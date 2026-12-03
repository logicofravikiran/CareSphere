package com.ravikiran.caresphere_backend.Service;

import com.ravikiran.caresphere_backend.Model.Medical_Record;
import com.ravikiran.caresphere_backend.Repo.MedicalRecordRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;

import java.util.List;

@Service
public class MedicalRecordService {
    @Autowired
    private MedicalRecordRepo medicalRecordRepo;

    public Medical_Record findById(Integer id) {
        return medicalRecordRepo.findById(id).orElse(null);
    }

    @RequestMapping("/medical-records")
    public List<Medical_Record> findAll() {
        return medicalRecordRepo.findAll();
    }
}
