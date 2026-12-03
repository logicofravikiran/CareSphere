package com.ravikiran.caresphere_backend.Repo;

import com.ravikiran.caresphere_backend.Model.Appointment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AppointmentRepo extends JpaRepository<Appointment,Integer> {
}
