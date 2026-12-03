package com.ravikiran.caresphere_backend.Repo;

import com.ravikiran.caresphere_backend.Model.Medical_Record;
import com.ravikiran.caresphere_backend.Model.Prescription;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PrescriptionRepo  extends JpaRepository<Prescription,Integer> {
}
