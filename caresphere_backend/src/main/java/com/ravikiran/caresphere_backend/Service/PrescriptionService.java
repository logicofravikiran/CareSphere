package com.ravikiran.caresphere_backend.Service;

import com.ravikiran.caresphere_backend.Model.Prescription;
import com.ravikiran.caresphere_backend.Repo.PrescriptionRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class PrescriptionService {

    @Autowired
    private PrescriptionRepo prescriptionRepo;

    public Prescription findById(Integer id) {
        return prescriptionRepo.findById(id).orElse(null);
    }

    public List<Prescription> findAll(){
        return prescriptionRepo.findAll();
    }
}
