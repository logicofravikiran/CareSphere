package com.ravikiran.caresphere_backend.Service;

import com.ravikiran.caresphere_backend.Model.Patient;
import com.ravikiran.caresphere_backend.Repo.PatientRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class PatientService {
    @Autowired
    PatientRepo patientRepo;

    public Patient findPatientById(Integer id) {
        return patientRepo.findById(id).get();
    }

    public List<Patient> findAll() {
        return patientRepo.findAll();
    }

    public void savePatient(Patient patient) {
        patientRepo.save(patient);
    }

    public void deletePatientById(Integer id) {
        patientRepo.deleteById(id);
    }

    public Patient updatePatient(Patient patient,Integer id) {

        Patient existingPatient = patientRepo.findById(id).orElseThrow(()->new RuntimeException("Patient not found"));
        return patientRepo.save(patient);
    }
}
