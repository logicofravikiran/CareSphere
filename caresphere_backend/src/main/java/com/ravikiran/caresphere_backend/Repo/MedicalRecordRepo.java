package com.ravikiran.caresphere_backend.Repo;

import com.ravikiran.caresphere_backend.Model.Medical_Record;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface MedicalRecordRepo extends JpaRepository<Medical_Record, Integer> {
}
