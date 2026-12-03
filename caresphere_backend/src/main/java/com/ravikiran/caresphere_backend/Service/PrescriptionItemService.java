package com.ravikiran.caresphere_backend.Service;

import com.ravikiran.caresphere_backend.Model.PrescriptionItem;
import com.ravikiran.caresphere_backend.Repo.PrescriptionItemRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class PrescriptionItemService {

    @Autowired
    private PrescriptionItemRepo prescriptionItemRepo;

    public PrescriptionItem findPrescritionItemById(Integer id) {
        return prescriptionItemRepo.findById(id).orElse(null);
    }

    public List<PrescriptionItem> findAllPrescriptionItems() {
        return prescriptionItemRepo.findAll();
    }
}
