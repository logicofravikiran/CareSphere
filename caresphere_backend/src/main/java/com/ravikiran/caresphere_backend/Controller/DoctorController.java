package com.ravikiran.caresphere_backend.Controller;

import com.ravikiran.caresphere_backend.Model.Doctor;
import com.ravikiran.caresphere_backend.Service.DoctorService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class DoctorController {

    @Autowired
    DoctorService doctorService;

    @RequestMapping("/doctors/{id}")
    public Doctor getDoctorById(@PathVariable Integer id) {
        return doctorService.getDoctorById(id);
    }

    @RequestMapping("/doctors")
    public List<Doctor> getAllDoctors(){
        return doctorService.getAllDoctors();
    }

    @PostMapping("/doctors")
    public void saveDoctor(@RequestBody Doctor doctor) {
        doctorService.saveDoctor(doctor);
    }

    @DeleteMapping("/doctors/{id}")
    public void deleteDoctorById(@PathVariable Integer id) {
        doctorService.deleteDoctor(id);
    }

    @PutMapping("/doctors/{id}")
    public Doctor updateDoctor(@RequestBody Doctor doctor,@PathVariable Integer id) {
        return doctorService.updateDoctor(doctor,id);
    }
}
