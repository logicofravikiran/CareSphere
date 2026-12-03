package com.ravikiran.caresphere_backend.Controller;

import com.ravikiran.caresphere_backend.Model.Patient;
import com.ravikiran.caresphere_backend.Repo.PatientRepo;
import com.ravikiran.caresphere_backend.Service.PatientService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class PatientController {

    @Autowired
    private PatientService patientService;

    @RequestMapping("/patients/{id}")
    public Patient findByPatientId(@PathVariable Integer id) {
        return patientService.findPatientById(id);
    }

    @RequestMapping("/patients")
    public List<Patient> findAllPatients() {
        return patientService.findAll();
    }

    @PostMapping("/patients")
    public void savePatient(@RequestBody Patient patient) {
        patientService.savePatient(patient);
    }

    @DeleteMapping("/patients/{id}")
    public void deletePatientById(@PathVariable Integer id) {
        patientService.deletePatientById(id);
    }

    @PutMapping("/patients/{id}")
    public Patient updatePatient(@RequestBody Patient patient,@PathVariable Integer id) {
        return patientService.updatePatient(patient,id);
    }
}
