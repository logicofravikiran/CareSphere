package com.ravikiran.caresphere_backend.Service;

import com.ravikiran.caresphere_backend.Model.Department;
import com.ravikiran.caresphere_backend.Model.Doctor;
import com.ravikiran.caresphere_backend.Repo.DoctorRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class DoctorService {
    @Autowired
    DoctorRepo doctorRepo;

    public Doctor getDoctorById(Integer doctor_id) {
        return doctorRepo.getOne(doctor_id);
    }

    public List<Doctor> getAllDoctors() {
        return doctorRepo.findAll();
    }

    public void saveDoctor(Doctor doctor) {
        doctorRepo.save(doctor);
    }

    public void deleteDoctor(Integer doctor_id) {
        doctorRepo.deleteById(doctor_id);
    }

    public Doctor updateDoctor(Doctor doctor,Integer doctor_id) {
        return doctorRepo.save(doctor);
    }

}
