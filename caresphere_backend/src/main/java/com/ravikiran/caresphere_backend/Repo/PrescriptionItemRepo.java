package com.ravikiran.caresphere_backend.Repo;

import com.ravikiran.caresphere_backend.Model.PrescriptionItem;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PrescriptionItemRepo extends JpaRepository<PrescriptionItem, Integer> {
}
