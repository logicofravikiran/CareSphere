package com.ravikiran.caresphere_backend.Service;

import com.ravikiran.caresphere_backend.Model.Appointment;
import com.ravikiran.caresphere_backend.Model.Doctor;
import com.ravikiran.caresphere_backend.Model.Patient;
import com.ravikiran.caresphere_backend.Repo.AppointmentRepo;
import com.ravikiran.caresphere_backend.Repo.DoctorRepo;
import com.ravikiran.caresphere_backend.Repo.PatientRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class AppointmentService {
    @Autowired
    private AppointmentRepo appointmentRepo;

    @Autowired
    private DoctorRepo doctorRepo;

    @Autowired
    private PatientRepo patientRepo;


    public Appointment findById(Integer id) {
        return appointmentRepo.findById(id).orElse(null);
    }

    public List<Appointment> findAll() {
        return appointmentRepo.findAll();
    }

    public Appointment addAppointment(Appointment appointment) {
        Integer docId = appointment.getDoctor().getDoctor_id();
        LocalDateTime timeStamp = appointment.getAppointment_at();
        String status = appointment.getStatus();
        List<Appointment> appointments = appointmentRepo.findAll();
        for (Appointment a : appointments) {
            if (a.getDoctor().getDoctor_id().equals(docId) &&
                    a.getAppointment_at().equals(timeStamp)) {
                throw new RuntimeException("This Doctor's Slot Not Available.\n Choos Another Doctor or Another Slot.");
            }
        }
        Doctor doctor = doctorRepo.findById(
                appointment.getDoctor().getDoctor_id()
        ).orElseThrow(() -> new RuntimeException("Doctor not found"));

        Patient patient = patientRepo.findById(
                appointment.getPatient().getPatient_id()
        ).orElseThrow(() -> new RuntimeException("Patient not found"));

        appointment.setDoctor(doctor);
        appointment.setPatient(patient);

        return appointmentRepo.save(appointment);
    }

    public void deleteAppointment(Integer id) {
        appointmentRepo.deleteById(id);
    }

    public Appointment updateAppointment(Appointment appointment, Integer id) {
        Appointment existingAppointment = appointmentRepo.findById(id).orElseThrow(() -> new RuntimeException("appointment not found"));
        return appointmentRepo.save(appointment);
    }
}
