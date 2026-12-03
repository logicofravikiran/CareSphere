package com.ravikiran.caresphere_backend.Repo;

import com.ravikiran.caresphere_backend.Model.Doctor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DoctorRepo extends JpaRepository<Doctor,Integer> {
}
