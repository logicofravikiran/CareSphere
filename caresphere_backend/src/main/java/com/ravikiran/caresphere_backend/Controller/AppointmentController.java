package com.ravikiran.caresphere_backend.Controller;

import com.ravikiran.caresphere_backend.Model.Appointment;
import com.ravikiran.caresphere_backend.Service.AppointmentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class AppointmentController {
    @Autowired
    private AppointmentService appointmentService;

    @GetMapping("/appointments/{id}")
    public Appointment findById(@PathVariable Integer id) {
        return appointmentService.findById(id);
    }
    @GetMapping("/appointments")
    public List<Appointment> findAll() {
        return appointmentService.findAll();
    }

    @PostMapping("/appointments")
    public Appointment addAppointment(@RequestBody Appointment appointment) {
        return appointmentService.addAppointment(appointment);
    }

    @DeleteMapping("/appointments/{id}")
    public void deleteAppointment(@PathVariable Integer id) {
        appointmentService.deleteAppointment(id);
    }

    @PutMapping("/appointments/{id}")
    public Appointment updateAppointment(@RequestBody Appointment appointment,@PathVariable Integer id) {
        return appointmentService.updateAppointment(appointment,id);
    }

}
