package com.ravikiran.caresphere_backend.Service;

import com.ravikiran.caresphere_backend.Model.Admission;
import com.ravikiran.caresphere_backend.Repo.AdmissionRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AdmissionService {

    @Autowired
    private AdmissionRepo admissionRepo;

    public Admission findById(Integer id) {
        return admissionRepo.findById(id).orElse(null);
    }

    public List<Admission> findAll() {
        return admissionRepo.findAll();
    }
}
