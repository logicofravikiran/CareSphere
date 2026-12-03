package com.ravikiran.caresphere_backend.Repo;

import com.ravikiran.caresphere_backend.Model.Admission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AdmissionRepo extends JpaRepository<Admission, Integer> {
}
